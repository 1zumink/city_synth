export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

// amount от 0 до 1 → значение между краями диапазона
export function mix([from, to], amount) {
  return from + (to - from) * amount
}

// то же по логарифмической шкале — для частот
export function mixFrequency([from, to], amount) {
  return from * Math.pow(to / from, amount)
}

// НАСЫЩЕННОСТЬ — доля квартала → сила звука, обе от 0 до 1. Вначале растёт
// быстрее: первые дома уже слышно, но расти есть куда до самого конца
export function saturate(share) {
  return 1 - Math.pow(1 - share, 1.6)
}

// целое случайное от min до max включительно
export function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

// ЕВКЛИДОВ РИТМ — pulses ударов как можно ровнее по steps шагам.
// euclid(3, 8) → x..x..x. ; rotation сдвигает рисунок по кругу,
// чтобы соседние дома с одинаковой высотой не били в одну долю
export function euclid(pulses, steps, rotation = 0) {
  return Array.from({ length: steps }, (_, step) => {
    if (pulses <= 0) return false
    const index = (step + steps - (rotation % steps)) % steps
    return (index * pulses) % steps < pulses
  })
}

// ИЗИНГИ — t от 0 до 1 → прогресс анимации от 0 до 1

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3)
}

// с перелётом и возвратом: дом «выпрыгивает» чуть выше и оседает
export function easeOutBack(t, overshoot = 1.70158) {
  const c3 = overshoot + 1
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2)
}

// плавное приближение к цели, не зависящее от частоты кадров
export function approach(dt, speed) {
  return 1 - Math.exp(-dt * speed)
}

// имя файла по текущему времени: concrete-ivy-2026-12-04-1530.png
export function timestampName(extension) {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}`

  return `concrete-ivy-${date}-${time}.${extension}`
}

export function download(url, fileName) {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
}
