import { UnavailableModule } from "@/components/unavailable-module";
import { heading } from "@/components/portal-styles";

export default function MessagesPage() {
  return (
    <>
      <h1 className={heading}>Wiadomości</h1>
      <UnavailableModule />
    </>
  );
}
