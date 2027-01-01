// The prompt stays visible and selectable if a webview blocks clipboard access.
for (const box of document.querySelectorAll('.guide-snippet')) {
  const text = box.querySelector('.guide-prompt')
  const button = box.querySelector('button')
  const status = box.querySelector('[role="status"]')
  if (!text || !button || !status) continue
  let timer
  button.hidden = false
  button.addEventListener('click', async () => {
    clearTimeout(timer)
    status.textContent = ''
    try {
      await navigator.clipboard.writeText(text.textContent)
      button.textContent = 'Copied!'
      status.textContent = 'Prompt copied to clipboard.'
      status.classList.add('copy-success')
    } catch {
      button.textContent = 'Copy prompt'
      status.classList.remove('copy-success')
      status.textContent = 'Select the prompt above and choose Copy.'
      const selection = window.getSelection()
      if (selection) {
        const range = document.createRange()
        range.selectNodeContents(text)
        selection.removeAllRanges()
        selection.addRange(range)
        status.textContent = 'Choose Copy from the menu, or press ⌘C or Ctrl+C.'
      }
    }
    timer = setTimeout(() => {
      button.textContent = 'Copy prompt'
      status.textContent = ''
    }, 3200)
  })
}
