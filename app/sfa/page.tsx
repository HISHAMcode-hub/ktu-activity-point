import { PendingQueue } from "../../components/PendingQueue";
import { PageHeader } from "../../components/ui/PageHeader";
import { listPendingSubmissions } from "../../lib/data";

export default async function PendingPage() {
  const pending = await listPendingSubmissions();
  return (
    <>
      <PageHeader title="Pending verification" subtitle="Open each certificate, check it against the details, then decide." />
      <PendingQueue initial={pending} />
    </>
  );
}
