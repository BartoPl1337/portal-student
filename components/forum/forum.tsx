import { UnavailableModule } from "@/components/shared/unavailable-module";
import { heading } from "@/components/shared/portal-styles";

export default function ForumPage() {
  return (
    <>
      <h1 className={heading}>Forum</h1>
      <UnavailableModule />
    </>
  );
}
