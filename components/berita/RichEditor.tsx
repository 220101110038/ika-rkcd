"use client";

import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-md border border-ink/15 bg-white" />,
});

const MODULES = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ["bold", "italic", "underline", "blockquote"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link"],
    ["clean"],
  ],
};

const FORMATS = ["header", "bold", "italic", "underline", "blockquote", "list", "link"];

export default function RichEditor({
  value,
  onChange,
  placeholder,
  invalid,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  invalid?: boolean;
}) {
  return (
    <div className={`rich-editor ${invalid ? "rich-editor-invalid" : ""}`}>
      <ReactQuill
        theme="snow"
        value={value}
        onChange={(html) => onChange(html === "<p><br></p>" ? "" : html)}
        modules={MODULES}
        formats={FORMATS}
        placeholder={placeholder}
      />
    </div>
  );
}
