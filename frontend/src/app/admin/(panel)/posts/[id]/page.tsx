import { notFound } from "next/navigation";
import { EditPost } from "@/components/admin/EditPost";

type Props = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: Props) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) {
    notFound();
  }
  // key: farklı bir yazıya geçilince önceki yazının durumu taşınmaz.
  return <EditPost key={id} id={Number(id)} />;
}
