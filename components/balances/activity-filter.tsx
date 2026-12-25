"use client";

import { useState, type ReactNode } from "react";
import { Rail } from "@/components/desktop/rail";

/** Desktop: the tool pill shows all of the activity, only real money, or only the guessed cuts (desktop.css hides the rest). */
export function ActivityFilter({ children }: { children: ReactNode }) {
  const [show, setShow] = useState("all");
  return (
    <div className="contents" data-show={show}>
      <Rail
        label="Activity"
        value={show}
        onChange={setShow}
        items={[
          { value: "all", label: "All activity", text: "All" },
          { value: "real", label: "Real money: recharges and fixes", text: "Real" },
          { value: "cuts", label: "Guessed cuts", text: "Cuts" },
        ]}
      />
      {children}
    </div>
  );
}
