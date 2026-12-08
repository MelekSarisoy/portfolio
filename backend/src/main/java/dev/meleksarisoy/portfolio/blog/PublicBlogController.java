package dev.meleksarisoy.portfolio.blog;

import dev.meleksarisoy.portfolio.blog.BlogDtos.PostDetail;
import dev.meleksarisoy.portfolio.blog.BlogDtos.PostSummary;
import dev.meleksarisoy.portfolio.blog.BlogDtos.TagWithCount;
import dev.meleksarisoy.portfolio.common.PageResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicBlogController {

    private final PostService postService;

    public PublicBlogController(PostService postService) {
        this.postService = postService;
    }

    @GetMapping("/posts")
    public PageResponse<PostSummary> posts(
            @RequestParam(required = false) String tag,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return postService.listPublic(tag, page, size);
    }

    @GetMapping("/posts/{slug}")
    public PostDetail post(@PathVariable String slug) {
        return postService.getPublic(slug);
    }

    @GetMapping("/tags")
    public List<TagWithCount> tags() {
        return postService.listPublicTags();
    }
}
