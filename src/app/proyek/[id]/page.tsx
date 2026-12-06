import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getProjectsWithFinancials } from "@/lib/calculations";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [projects, rabItems] = await Promise.all([
    getProjectsWithFinancials(),
    prisma.rabItem.findMany({
      where: { projectId: id },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const project = projects.find((p) => p.id === id);
  if (!project) {
    notFound();
  }

  return <ProjectDetailClient project={project} rabItems={rabItems} />;
}
