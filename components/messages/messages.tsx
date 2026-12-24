import { UnavailableModule } from "@/components/shared/unavailable-module";
import { heading } from "@/components/shared/portal-styles";

export default function MessagesPage() {
  return (
    <>
      <h1 className={heading}>Wiadomości</h1>
      <UnavailableModule />
    </>
  );
}
