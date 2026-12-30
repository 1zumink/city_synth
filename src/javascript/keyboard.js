// КЛАВИАТУРА — bindings: { 'KeyR': () => …, … }.
// Используем e.code, а не e.key — раскладка (рус/англ) не важна.
// Стрелки можно держать: полосы едут, пока клавиша нажата

export function initKeyboard(bindings) {
  document.addEventListener('keydown', (e) => {
    if (e.repeat && !e.code.startsWith('Arrow')) return
    if (e.metaKey || e.ctrlKey || e.altKey) return

    const action = bindings[e.code]
    if (!action) return

    e.preventDefault()
    action()
  })
}
