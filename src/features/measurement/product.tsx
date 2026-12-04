"use client";
import { useEffect } from "react";
import { choice, track } from "./browser";

export function ProductMeasurement({ id }: { id: string }) {
  useEffect(() => {
    let measured = false;
    function view() {
      if (!measured && choice()?.ga) {
        track({ name: "view_item", product: id, quantity: 1 });
        measured = true;
      }
    }
    view();
    window.addEventListener("ap-measured-page", view);
    return () => window.removeEventListener("ap-measured-page", view);
  }, [id]);
  return null;
}
