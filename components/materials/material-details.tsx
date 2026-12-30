import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Materials } from "@/components/courses/types";
import { FavoriteButton } from "./favorite-button";

export function MaterialDetails({ file }: { file: Materials }) {
  return (
    <>
      <small>{file.description}</small>
      <p>{file.uploadedByName}</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="primary">
          <a href={file.fileUrl} target="_blank" rel="noopener">
            <FileText />
            Otwórz PDF
          </a>
        </Button>
        <FavoriteButton file={file} full />
      </div>
    </>
  );
}
