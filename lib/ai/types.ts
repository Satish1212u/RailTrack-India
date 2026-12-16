import {
  TrainStatusResult,
  TrainRouteResult,
  TrainLookupResult,
  TrainsBetweenResult,
} from "@/types/railway";

export type MessageRole = "user" | "assistant" | "system";

export type IntentType =
  | "TRAIN_LIVE_STATUS"
  | "TRAIN_INFO"
  | "DELAY_ANALYSIS"
  | "NEXT_STATION"
  | "STATION_ETA"
  | "ROUTE_TIMETABLE"
  | "BETWEEN_STATIONS"
  | "RAILWAY_FAQ"
  | "JOURNEY_ASSISTANCE"
  | "GREETING"
  | "UNKNOWN";

export interface ExtractedEntities {
  trainNumber?: string;
  trainName?: string;
  sourceStation?: string;
  destinationStation?: string;
  stationCode?: string;
  topic?: string;
}

export interface DetectedIntent {
  intent: IntentType;
  confidence: number;
  entities: ExtractedEntities;
  rawQuery: string;
}

export interface AgentStructuredData {
  type: "train_status" | "train_info" | "train_route" | "between_stations" | "faq" | "quick_help";
  trainStatus?: TrainStatusResult;
  trainInfo?: TrainLookupResult;
  trainRoute?: TrainRouteResult;
  betweenTrains?: TrainsBetweenResult[];
  faqTopic?: {
    title: string;
    category: string;
    summary: string;
    details: string[];
    tips?: string[];
  };
  actions?: Array<{
    label: string;
    query: string;
    variant?: "primary" | "secondary";
  }>;
}

export interface AgentMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  intent?: IntentType;
  structuredData?: AgentStructuredData;
  suggestedQuestions?: string[];
  isThinking?: boolean;
}

export interface AgentChatRequest {
  message: string;
  history?: Array<{
    role: MessageRole;
    content: string;
  }>;
  context?: {
    currentTrainNumber?: string;
    currentStationCode?: string;
  };
}

export interface AgentChatResponse {
  success: boolean;
  message: AgentMessage;
  error?: string;
}
