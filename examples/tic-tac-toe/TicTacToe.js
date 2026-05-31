import { createApp, h, hString, hFragment } from '../../packages/runtime/dist/fe-fwk.js'

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function checkWinner(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]
    }
  }
  if (board.every(cell => cell !== null)) {
    return 'draw'
  }
  return null
}

const initialState = {
  board: Array(9).fill(null),
  currentPlayer: 'X',
  winner: null,
}

const reducers = {
  clickCell: (state, index) => {
    if (state.board[index] || state.winner) {
      return state
    }
    const newBoard = [...state.board]
    newBoard[index] = state.currentPlayer
    const winner = checkWinner(newBoard)
    return {
      ...state,
      board: newBoard,
      currentPlayer: winner ? state.currentPlayer : state.currentPlayer === 'X' ? 'O' : 'X',
      winner,
    }
  },
  reset: () => ({
    board: Array(9).fill(null),
    currentPlayer: 'X',
    winner: null,
  }),
}

function App(state, emit) {
  return hFragment([
    h('h1', { class: 'title' }, [hString('Крестики-нолики')]),
    StatusMessage(state),
    Board(state, emit),
    h('button', {
      class: 'reset-btn',
      on: { click: () => emit('reset') },
    }, [hString('Сбросить')]),
  ])
}

function StatusMessage({ winner, currentPlayer }) {
  let text
  if (winner === 'draw') {
    text = 'Ничья!'
  } else if (winner) {
    text = `Игрок ${winner} выиграл!`
  } else {
    text = `Сейчас ходит: ${currentPlayer}`
  }
  return h('p', { class: 'status' }, [hString(text)])
}

function Board({ board }, emit) {
  const rows = []
  for (let r = 0; r < 3; r++) {
    const cells = []
    for (let c = 0; c < 3; c++) {
      const index = r * 3 + c
      const value = board[index]
      cells.push(
        h('td', {}, [
          h('button', {
            class: value ? `cell ${value.toLowerCase()}` : 'cell',
            on: { click: () => emit('clickCell', index) },
            ...(value || null) ? { disabled: '' } : {},
          }, [hString(value || '')])
        ])
      )
    }
    rows.push(h('tr', {}, cells))
  }
  return h('table', { class: 'board' }, rows)
}

createApp({ state: initialState, reducers, view: App }).mount(
  document.getElementById('app')
)
