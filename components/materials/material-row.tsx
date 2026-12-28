import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { primaryButton } from "@/components/shared/portal-styles";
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
      <button
        className={cn(
          "min-w-0 flex-1 rounded-xl px-[3px] wrap-anywhere",
          compact
            ? "min-h-[62px] py-2 mobile:min-h-[70px]"
            : "min-h-[70px] py-3",
        )}
        onClick={() =>
          open({
            title: material.title,
            body: (
              <>
                <small>{material.description}</small>
                <p>{material.uploadedByName}</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    className={primaryButton}
                    href={material.fileUrl}
                    target="_blank"
                    rel="noopener"
                  >
                    <FileText />
                    Otwórz PDF
                  </a>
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
      </button>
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
