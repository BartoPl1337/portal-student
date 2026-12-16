import {
  Binary,
  BookOpen,
  Box,
  BrainCircuit,
  CodeXml,
  Database,
  GitBranch,
  Languages,
  Network,
  Scale,
  Sigma,
  Terminal,
  Workflow,
} from "lucide-react";

export function CourseIcon({
  name,
  className,
}: {
  name?: string | null;
  className?: string;
}) {
  switch (name) {
    case "workflow":
      return <Workflow className={className} />;
    case "database":
      return <Database className={className} />;
    case "sigma":
      return <Sigma className={className} />;
    case "code":
      return <CodeXml className={className} />;
    case "network":
      return <Network className={className} />;
    case "terminal":
      return <Terminal className={className} />;
    case "git":
      return <GitBranch className={className} />;
    case "box":
      return <Box className={className} />;
    case "brain":
      return <BrainCircuit className={className} />;
    case "binary":
      return <Binary className={className} />;
    case "languages":
      return <Languages className={className} />;
    case "scale":
      return <Scale className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}
