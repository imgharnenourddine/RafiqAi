export type VoiceIntent =
  | "scan_book"
  | "continue_reading"
  | "ask_question"
  | "open_library"
  | "change_voice"
  | "change_speed"
  | "help"
  | "NAVIGATE_HOME"
  | "NAVIGATE_LIBRARY"
  | "NAVIGATE_PROFILE"
  | "NAVIGATE_SCANNER"
  | "START_READING"
  | "PAUSE_READING"
  | "RESUME_READING"
  | "REPEAT_TEXT"
  | "NEXT_CHAPTER"
  | "PREVIOUS_CHAPTER"
  | "EXPLAIN_WORD"
  | "UNKNOWN";

export type VoiceState = "idle" | "listening" | "processing" | "speaking";

export interface VoiceCommandResponse {
  transcript: string;
  intent: VoiceIntent;
  responseText: string;
  action?: {
    type: "NAVIGATE" | "PLAY_AUDIO" | "UPDATE_SETTING" | "NONE";
    screen?: string;
    payload?: unknown;
  };
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
}
