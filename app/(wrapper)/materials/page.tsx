import { Materials } from "@/components/material-list";
import { heading } from "@/components/portal-styles";

export default function MaterialsPage() {
  return (
    <>
      <h1 className={heading}>Pliki</h1>
      <Materials />
    </>
  );
}
