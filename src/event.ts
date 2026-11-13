import { EventEmitter } from "expo";

export const EventType = {
  TabPress: "tabPress",
  TabLongPress: "tabLongPress",
} as const;

export type EventType = (typeof EventType)[keyof typeof EventType];

export type EventsMap = {
  [EventType.TabPress]: (target?: string) => void;
  [EventType.TabLongPress]: (target?: string) => void;
};

export const Emitter = new EventEmitter<EventsMap>();
