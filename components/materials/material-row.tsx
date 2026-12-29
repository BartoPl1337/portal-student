import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { usePortal } from "@/components/layout/portal-context";
import { FavoriteButton } from "./favorite-button";
import { Materials } from "../courses/types";

export function MaterialRow({
  material,
  compact,
}: {
  material: Materials;
  compact: boolean;
}) {
  const { open } = usePortal();
  return (
    <li className="flex items-center gap-2 border-b border-rule last:border-0">
      <Button
        variant="file-row"
        className={
          compact ? "min-h-[62px] py-2 mobile:min-h-[70px]" : "min-h-[70px]"
        }
        onClick={() =>
          open({
            title: material.title,
            body: (
              <>
                <small>{material.description}</small>
                <p>{material.uploadedByName}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="primary">
                    <a href={material.fileUrl} target="_blank" rel="noopener">
                      <FileText />
                      Otwórz PDF
                    </a>
                  </Button>
                  <FavoriteButton file={material} full />
                </div>
              </>
            ),
          })
        }
      >
        <FileText className={compact ? "text-accent" : "text-dim"} />
        <span>
          <b className="font-[590]">{material.title}</b>
          <small className="text-[14px] mobile:text-[13px]">
            {compact
              ? material.description
              : material.title + " · " + material.uploadedByName}
          </small>
        </span>
      </Button>
      {compact && (
        <time
          className="shrink-0 text-[13px] text-dim max-[540px]:hidden"
          dateTime={new Date(material._creationTime).toISOString()}
        >
          {new Date(material._creationTime).toLocaleDateString("pl-PL", {
            day: "numeric",
            month: "long",
          })}
        </time>
      )}
      <FavoriteButton file={material} />
    </li>
  );
}
