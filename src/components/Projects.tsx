import { getProjects } from "@/sanity/lib/queries";
import { ProjectCard } from "./ProjectCard";
import { Card } from "./ui/card";

export const Projects = async () => {
    const projects = await getProjects();

    return (
        <>
            {projects.length === 0 ? (
                <Card className="border-dashed p-10 text-center bg-transparent">
                    <p className="text-sm text-muted-foreground">
                        No projects... sadly
                    </p>
                </Card>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
                    {projects.map((project, index) => (
                        <ProjectCard
                            key={project._id}
                            project={project}
                            index={index}
                        />
                    ))}
                </div>
            )}
        </>
    );
};
