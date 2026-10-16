import { BlogListingSkeleton } from "../../blog-skeletons";

// Tag feeds have no featured post, unlike the main feed's skeleton they'd otherwise inherit.
export default function BlogTagLoading() {
  return <BlogListingSkeleton featured={false} />;
}
