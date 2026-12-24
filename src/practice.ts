import { answers, grade, type Lab } from './math.ts'
import { icon } from './icons.ts'
import { t, type Key } from './i18n.ts'

export function freshQuiz() {
  return { index: 0, score: 0, input: '', result: null as ReturnType<typeof grade> | null }
}
export type Quiz = ReturnType<typeof freshQuiz>

export function practice(lab: Lab, quiz: Quiz) {
  const { index, result, score } = quiz
  const total = answers[lab].length
  const heading = `<h2 id="dialog-title">${t('practice')}</h2>`
  if (index === total)
    return (
      heading +
      `<div class="complete">
    <strong>${score} / ${total}</strong><h3>${t('results')}</h3>
    <p>${t('score', { n: score, total })}</p></div>
    <div class="buttons"><button data-act="retry" class="action">${icon('reset')}${t('retry')}</button>
    <button data-act="close" class="action primary">${t('back')}</button></div>`
    )
  const graded = result === 'correct' || result === 'incorrect'
  return (
    heading +
    `<div class="question">${t('question', { n: index + 1, total })}</div>
    <form id="quiz">
      <p class="problem">${t((lab + 'Q' + (index + 1)) as Key)}</p>
      <label for="answer">${t('answer')}</label>
      <input id="answer" aria-describedby="feedback" aria-invalid="${result === 'blank' || result === 'invalid'}" autocomplete="off" maxlength="30" type="text" placeholder="${t('placeholder')}" ${graded ? 'readonly' : ''}>
      <div id="feedback" role="status">${
        result
          ? `<div class="feedback ${result}"><b>${t(result)}</b>
        ${graded ? `<p>${t((lab + 'A' + (index + 1)) as Key)}</p>` : ''}</div>`
          : ''
      }</div>
      <button class="action primary" type="submit">${t(graded ? (index === total - 1 ? 'finish' : 'next') : 'check')}${icon('arrow')}</button>
    </form>`
  )
}
export function submit(lab: Lab, quiz: Quiz) {
  if (quiz.result === 'correct' || quiz.result === 'incorrect') {
    quiz.index++
    quiz.input = ''
    quiz.result = null
  } else {
    quiz.result = grade(lab, quiz.index, quiz.input)
    if (quiz.result === 'correct') quiz.score++
  }
}
