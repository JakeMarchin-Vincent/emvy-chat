# One chat component, two offline examples

[Directory](../README.md) · [Audit application source and tests](../chat.md)

Download this repository with **Code → Download ZIP**, unzip it and keep the `chat` folder together. Open either HTML file in a browser. No server, account, model or install required. GitHub’s file viewer shows source, not a running demo.

* **[Harbour walk](index.html)**: tick the lost reply option and send “When?”. Type your next draft while waiting. Choose Retry. You should see one reply and keep your draft.
* **[Draft room](workspace.html)**: type `check`. Read the proposed edit, choose **Use suggestion**, undo it, save the text and reopen it. The rule only checks “is confirmed”. It is not a general approval check. Use fictional text. Only the text file persists.
* **[Offline tests](tests.html)**: open the file and look for 11 passes followed by `DONE`.

## Connect your own host

Both examples load the same [chat.js](chat.js). Mount once on a fresh element with a height. The host supplies the reply function. For example, with `chat.js` beside your page:

```html
<div id="thread" style="height:420px"></div>
<script src="chat.js"></script>
<script>
const chat = mountChat(document.querySelector('#thread'), {
  peer: 'Local echo',
  onSend: async ({id, text}) => `You wrote: ${text}`
});
</script>
```

The callback must return a non-empty string or reject. While waiting, the next draft is available as `chat.draft`. A retry uses the same ID. Before doing real work, the server must check access, set a timeout, and handle repeated IDs for that user and conversation as a single request. Keep credentials off the page. On a user or thread change, remove the previous element and mount a fresh one. Never move a pending request to a different account.

These are original browser examples with scripted replies, not extracts from a production product. No login, persistent chat history, rich canvas, live model or product integration is included.
