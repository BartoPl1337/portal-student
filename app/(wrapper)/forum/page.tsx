import { UnavailableModule } from "@/components/unavailable-module";
import { heading } from "@/components/portal-styles";

export default function ForumPage() {
  return (
    <>
      <h1 className={heading}>Forum</h1>
      <UnavailableModule />
    </>
  );
}
