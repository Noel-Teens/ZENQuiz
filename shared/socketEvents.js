/**
 * Shared Socket.IO Event Constants
 * Single source of truth — imported by server, client, and host-ui
 */
const SOCKET_EVENTS = {
  // Participant → Host
  JOIN_SESSION: 'join_session',
  SUBMIT_ANSWER: 'submit_answer',

  // Host → Participants
  PLAYER_JOINED: 'player_joined',
  QUESTION_BROADCAST: 'question_broadcast',
  TIMER_UPDATE: 'timer_update',
  LEADERBOARD_UPDATE: 'leaderboard_update',
  SESSION_END: 'session_end',

  // Host control events
  HOST_JOIN_SESSION: 'host_join_session',
  START_GAME: 'start_game',
  NEXT_QUESTION: 'next_question',
  ANSWER_RESULT: 'answer_result',

  // Connection events
  PLAYER_DISCONNECTED: 'player_disconnected',
  PLAYER_RECONNECTED: 'player_reconnected',
  REJOIN_SESSION: 'rejoin_session',
  ERROR: 'error_event'
};

// CommonJS export for server-side usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SOCKET_EVENTS };
}
