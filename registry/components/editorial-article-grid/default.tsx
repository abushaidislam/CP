"use client";

import React from "react";
import {
  EditorialArticleGrid,
  type EditorialGridColumns,
  type EditorialGridTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  columns: 3,
  accentColor: "#7ccf00",
  showDate: true,
  showArrow: true,
};

const VALID_THEMES: EditorialGridTheme[] = ["auto", "dark", "light"];
const VALID_COLUMNS: EditorialGridColumns[] = [1, 2, 3];

export default function EditorialArticleGridDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: EditorialGridTheme = VALID_THEMES.includes(
    config.theme as EditorialGridTheme
  )
    ? (config.theme as EditorialGridTheme)
    : "auto";

  const parsedColumns = Number(config.columns);
  const columns: EditorialGridColumns = VALID_COLUMNS.includes(
    parsedColumns as EditorialGridColumns
  )
    ? (parsedColumns as EditorialGridColumns)
    : 3;

  return (
    <div className="flex min-h-[360px] w-full items-center justify-center p-4 sm:p-8">
      <EditorialArticleGrid
        theme={theme}
        columns={columns}
        accentColor={
          typeof config.accentColor === "string"
            ? config.accentColor
            : "#7ccf00"
        }
        showDate={Boolean(config.showDate)}
        showArrow={Boolean(config.showArrow)}
      />
    </div>
  );
}

export { EditorialArticleGridDemo as Demo, EditorialArticleGridDemo as demo };