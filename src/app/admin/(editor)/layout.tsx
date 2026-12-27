import { Suspense } from "react";
import { EditorGate } from "@/components/admin/admin-gate";
import { EditorLoading } from "@/components/editor/editor-loader";

export default function AdminEditorLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<EditorLoading />}>
      <EditorGate>{children}</EditorGate>
    </Suspense>
  );
}
