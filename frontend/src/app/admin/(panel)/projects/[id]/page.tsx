import { notFound } from "next/navigation";
import { EditProject } from "@/components/admin/EditProject";

type Props = { params: Promise<{ id: string }> };

export default async function EditProjectPage({ params }: Props) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) {
    notFound();
  }
  // key: farklı bir projeye geçilince önceki projenin durumu taşınmaz.
  return <EditProject key={id} id={Number(id)} />;
}
