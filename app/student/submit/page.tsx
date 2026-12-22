import { SubmissionForm } from "../../../components/SubmissionForm";
import { PageHeader } from "../../../components/ui/PageHeader";

export default function NewSubmission() {
  return (
    <>
      <PageHeader title="New submission" subtitle="Enter the details exactly as they appear on the certificate." />
      <SubmissionForm />
    </>
  );
}
