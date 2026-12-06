import { getProjectsWithFinancials } from "@/lib/calculations";
import { ProjectsClient } from "@/components/projects/projects-client";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await getProjectsWithFinancials();
  return <ProjectsClient initialProjects={projects} />;
}
