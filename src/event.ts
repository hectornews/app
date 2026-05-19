import { EventEmitter } from "expo";

export const EventType = {
  TabPress: "tabPress",
} as const;
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type EventType = (typeof EventType)[keyof typeof EventType];

export type EventsMap = {
  [EventType.TabPress]: (target?: string) => void;
};

export const Emitter = new EventEmitter<EventsMap>();
