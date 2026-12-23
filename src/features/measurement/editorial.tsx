"use client";
import { useEffect } from "react";
import { recordEditorial } from "./browser";

export function EditorialMeasurement() {
  // The audited page may finish streaming after the consent interface has mounted.
  useEffect(recordEditorial, []);
  return null;
}
