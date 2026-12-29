import Link from "next/link";

const ResourceReadmore = ({ link }: { link: string }) => {
  return (
    <span className="block font-mono mt-3">
      Read more{" "}
      <span className="text-blue-500">
        <Link target="_blank" href={link}>
          here
        </Link>
      </span>
    </span>
  );
};

export default ResourceReadmore;
