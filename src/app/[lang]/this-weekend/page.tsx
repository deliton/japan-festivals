import { soonPages } from "@/app/[lang]/_soon/pages";

export const dynamic = "force-dynamic";

const { generateMetadata, Page } = soonPages("weekend");

export { generateMetadata };

export default Page;
