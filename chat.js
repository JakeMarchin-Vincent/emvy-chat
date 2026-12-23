// Load as a classic script. Mount once on an empty div. See index.html for usage.
// onSend({id,text}) must settle with a nonblank reply string or reject.
// Before doing real work, the host must atomically deduplicate by conversation
// and id, returning the original reply on replay. Set a deadline in the host.
// Drafts and retry state live only for this mount. No network or storage here.
'use strict';
window.mountChat = function mountChat(element, {onSend, messages = [], peer = 'Support', draft = ''}) {
  if (typeof onSend !== 'function') throw new TypeError('Provide onSend');
  const root = element.attachShadow({mode: 'open'});
  root.innerHTML = `
    <style>
      :host {display:block; min-width:0; color:#192e2a; font:1rem/1.48 system-ui,sans-serif}
      * {box-sizing:border-box}
      section {display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(8rem,1fr) auto auto; height:100%; background:#fffefa}
      [role=log] {overflow:auto; padding:1.25rem; overscroll-behavior:contain}
      ol {margin:0; padding:0; list-style:none}
      li {width:fit-content; max-width:85%; overflow-wrap:anywhere; margin-bottom:1rem}
      li:last-child {margin-bottom:0}
      strong {display:block; font-size:.82rem; margin-bottom:.3rem; color:#435c54}
      p {white-space:pre-wrap; margin:0; padding:.7rem 1rem; background:#eff1ea; border-radius:3px 18px 18px}
      .mine {margin-left:auto}
      .mine strong {text-align:right}
      .mine p,button {background:#155345; color:white; border-radius:18px 3px 18px 18px}
      aside,form {display:flex; align-items:center; gap:.75rem; padding:.75rem 1rem}
      aside {color:#465a54; font-size:.9rem; justify-content:space-between; min-height:3rem}
      aside.failed {background:#fff1e0; color:#803500}
      form {border-top:1px solid #d6ddd8}
      textarea {flex:1; min-width:0; resize:none; border:1px solid #76857e; border-radius:12px; font:inherit; font-size:max(16px,1rem); padding:.55rem .75rem; color:inherit; background:white}
      textarea::placeholder {color:#536761}
      button {font:inherit; font-weight:650; border:none; border-radius:12px; padding:.6rem 1rem; min-height:46px; cursor:pointer}
      button:enabled:hover {background:#092f27}
      button:disabled {background:#dce5df; color:#485951; cursor:default}
      :focus-visible {outline:3px solid #975100; outline-offset:2px}
      [role=log]:focus-visible {outline-offset:-4px}
    </style>
    <section aria-label="Chat">
      <div role="log" aria-label="Messages" tabindex="0"><ol role="list"></ol></div>
      <aside><span role="status" aria-atomic="true"></span><button hidden type="button">Retry</button></aside>
      <form><textarea rows="2" aria-label="Message" placeholder="Write a message…"></textarea><button type="submit">Send</button></form>
    </section>`;
  const get = selector => root.querySelector(selector);
  const log = get('[role=log]'), field = get('textarea'), send = get('form button');
  const retry = get('aside button'), status = get('[role=status]');
  let pending = null, busy = false;

  function append({mine, text}) {
    const item = document.createElement('li');
    if (mine) item.className = 'mine';
    const name = document.createElement('strong');
    name.textContent = mine ? 'You' : peer;
    const body = document.createElement('p');
    body.dir = 'auto';
    body.textContent = text;
    item.append(name, body);
    get('ol').append(item);
    log.scrollTop = log.scrollHeight;
  }
  function controls() {
    send.disabled = Boolean(pending) || !field.value.trim();
    retry.hidden = busy || !pending;
    get('aside').classList.toggle('failed', !retry.hidden);
  }
  async function deliver() {
    if (busy || !pending) return;
    busy = true;
    field.focus({preventScroll:true});
    controls();
    status.textContent = 'Waiting for a reply…';
    try {
      const text = await onSend(pending);
      if (typeof text !== 'string' || !text.trim()) throw new TypeError();
      append({text});
      pending = null;
      status.textContent = '';
    } catch {
      status.textContent = 'No reply confirmed. Retry your last message.';
    } finally {
      busy = false;
      controls();
    }
  }
  get('form').onsubmit = event => {
    event.preventDefault();
    const text = field.value.trim();
    if (pending || !text) return;
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
    pending = Object.freeze({id, text});
    append({mine:true, text});
    field.value = '';
    void deliver();
  };
  retry.onclick = deliver;
  field.oninput = controls;
  field.onkeydown = event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) get('form').requestSubmit();
  };
  messages.forEach(append);
  field.value = draft;
  controls();
  return {get draft() {return field.value;}, focus() {field.focus();}};
};
