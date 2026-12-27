"use client";

import dynamic from "next/dynamic";
import type { EditorInitial } from "./editor";
import type { EditorAsset, EditorFont, EditorSong } from "./constants";

// Fabric.js perlukan browser (canvas DOM), jadi editor tidak dirender di server
const Editor = dynamic(() => import("./editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => <EditorLoading />,
});

export function EditorLoading() {
  return <div className="flex h-screen items-center justify-center bg-[#efebe4] text-sm text-muted">Memuatkan editor...</div>;
}

export function EditorLoader(props: {
  initial: EditorInitial | null;
  categories: { id: string; name: string }[];
  fonts: EditorFont[];
  assets: EditorAsset[];
  songs: EditorSong[];
}) {
  return <Editor {...props} />;
}
