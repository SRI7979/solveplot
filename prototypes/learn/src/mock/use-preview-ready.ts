"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

/** A local form must wait for its handler before accepting a submission. */
export function usePreviewReady() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}
