import { soonPages } from "@/app/[lang]/_soon/pages";

export const dynamic = "force-dynamic";

const { generateMetadata, Page } = soonPages("week");

export { generateMetadata };

export default Page;
