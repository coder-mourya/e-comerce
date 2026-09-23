"use client";

import { useEffect, useRef } from "react";
import "quill/dist/quill.snow.css";

export default function QuillEditor({ value, onChange }: any) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const quillRef = useRef<any>(null);

  useEffect(() => {
    if (!editorRef.current || quillRef.current) return;

    import("quill").then((Q) => {
      const Quill = Q.default;

      const quill = new Quill(editorRef.current!, {
        theme: "snow",
        modules: {
          toolbar: [
            [{ header: [1, 2, false] }],
            ["bold", "italic", "underline"],
            [{ list: "ordered" }, { list: "bullet" }],
            ["link"],
          ],
        },
      });

      quillRef.current = quill;

      quill.on("text-change", () => {
        onChange(quill.root.innerHTML);
      });

      // ✅ set initial value
      if (value) {
        quill.root.innerHTML = value;
      }
    });
  }, []);

  useEffect(() => {
    if (quillRef.current && value !== undefined) {
      const current = quillRef.current.root.innerHTML;

      if (value !== current) {
        quillRef.current.root.innerHTML = value || "";
      }
    }
  }, [value]);

  return <div ref={editorRef} style={{ height: 250 }} />;
}