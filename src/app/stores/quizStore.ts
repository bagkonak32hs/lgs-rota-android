import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Question, MistakeType } from '@core/types'

interface QuizAnswer {
  questionId: string
  selectedOption: string | null
  isCorrect: boolean | null
  timeSpentSeconds: number
  /** timeSpentSeconds içinde, ekrandan uzakta geçen bölüm */
  awaySeconds: number
  mistakeType: MistakeType | null
  hintLevel: number
  answeredAt: number | null
}

interface QuizState {
  // Current quiz session
  sessionId: string | null
  questions: Question[]
  currentIndex: number
  answers: QuizAnswer[]
  startedAt: number | null
  isComplete: boolean

  // Timer
  questionStartTime: number | null

  // UI state
  showSolution: boolean
  isAnswered: boolean

  // Actions
  startQuiz: (sessionId: string, questions: Question[]) => void
  answerQuestion: (questionId: string, option: string) => void
  revealSolution: () => void
  nextQuestion: () => void
  previousQuestion: () => void
  useHint: (questionId: string) => void
  addAway: (questionId: string, seconds: number) => void
  completeQuiz: () => void
  resetQuiz: () => void
}

export const useQuizStore = create<QuizState>()(
  immer((set) => ({
    sessionId: null,
    questions: [],
    currentIndex: 0,
    answers: [],
    startedAt: null,
    isComplete: false,
    questionStartTime: null,
    showSolution: false,
    isAnswered: false,

    startQuiz: (sessionId, questions) =>
      set((s) => {
        s.sessionId = sessionId
        s.questions = questions
        s.currentIndex = 0
        s.answers = questions.map((q) => ({
          questionId: q.id,
          selectedOption: null,
          isCorrect: null,
          timeSpentSeconds: 0,
          awaySeconds: 0,
          mistakeType: null,
          hintLevel: 0,
          answeredAt: null,
        }))
        s.startedAt = Date.now()
        s.isComplete = false
        s.questionStartTime = Date.now()
        s.showSolution = false
        s.isAnswered = false
      }),

    answerQuestion: (questionId, option) =>
      set((s) => {
        const question = s.questions.find((q) => q.id === questionId)
        if (!question) return

        const answer = s.answers.find((a) => a.questionId === questionId)
        if (!answer || answer.selectedOption !== null) return

        const elapsed = s.questionStartTime
          ? Math.floor((Date.now() - s.questionStartTime) / 1000)
          : 0

        const correctAnswer = Array.isArray(question.correctAnswer)
          ? question.correctAnswer[0]
          : question.correctAnswer

        answer.selectedOption = option
        answer.isCorrect = option === correctAnswer
        answer.timeSpentSeconds = answer.timeSpentSeconds + elapsed
        answer.answeredAt = Date.now()
        s.isAnswered = true
      }),

    revealSolution: () =>
      set((s) => {
        s.showSolution = true
      }),

    nextQuestion: () =>
      set((s) => {
        if (s.currentIndex < s.questions.length - 1) {
          s.currentIndex++
          s.showSolution = false
          s.isAnswered = s.answers[s.currentIndex]?.selectedOption !== null
          s.questionStartTime = Date.now()
        } else {
          s.isComplete = true
        }
      }),

    previousQuestion: () =>
      set((s) => {
        if (s.currentIndex > 0) {
          // Cevaplanmamış sorudan geri dönülürse geçen süre kaybolmaz
          const leaving = s.answers[s.currentIndex]
          if (leaving?.selectedOption === null && s.questionStartTime) leaving.timeSpentSeconds += Math.floor((Date.now() - s.questionStartTime) / 1000)
          s.currentIndex--
          s.showSolution = false
          s.isAnswered = s.answers[s.currentIndex]?.selectedOption !== null
          s.questionStartTime = Date.now()
        }
      }),

    useHint: (questionId) =>
      set((s) => {
        const answer = s.answers.find((a) => a.questionId === questionId)
        if (answer) {
          answer.hintLevel = Math.min(answer.hintLevel + 1, 2)
        }
      }),

    addAway: (questionId, seconds) =>
      set((s) => {
        const answer = s.answers.find((a) => a.questionId === questionId)
        if (answer && answer.selectedOption === null) answer.awaySeconds += seconds
      }),

    completeQuiz: () =>
      set((s) => {
        s.isComplete = true
      }),

    resetQuiz: () =>
      set((s) => {
        s.sessionId = null
        s.questions = []
        s.currentIndex = 0
        s.answers = []
        s.startedAt = null
        s.isComplete = false
        s.questionStartTime = null
        s.showSolution = false
        s.isAnswered = false
      }),
  }))
)

// Selectors
export const currentQuestion = (state: QuizState) => state.questions[state.currentIndex]
export const currentAnswer = (state: QuizState) =>
  state.answers.find((a) => a.questionId === state.questions[state.currentIndex]?.id)
export const quizProgress = (state: QuizState) => ({
  current: state.currentIndex + 1,
  total: state.questions.length,
  answered: state.answers.filter((a) => a.selectedOption !== null).length,
  correct: state.answers.filter((a) => a.isCorrect === true).length,
  wrong: state.answers.filter((a) => a.isCorrect === false).length,
})
