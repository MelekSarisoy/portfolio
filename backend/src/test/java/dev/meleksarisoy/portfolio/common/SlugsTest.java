package dev.meleksarisoy.portfolio.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SlugsTest {

    @Test
    void foldsTurkishCharacters() {
        assertThat(Slugs.slugify("Merhaba Dünya", 100)).isEqualTo("merhaba-dunya");
        assertThat(Slugs.slugify("ÇAĞRI ÖĞÜŞ İIıi", 100)).isEqualTo("cagri-ogus-iiii");
    }

    @Test
    void collapsesPunctuationAndTrimsEdges() {
        assertThat(Slugs.slugify("  --Hello__World!!  ", 100)).isEqualTo("hello-world");
        assertThat(Slugs.slugify("Spring Boot 4.2 & Docker", 100)).isEqualTo("spring-boot-4-2-docker");
    }

    @Test
    void returnsEmptyWhenNothingUsableRemains() {
        assertThat(Slugs.slugify("!!! ???", 100)).isEmpty();
        assertThat(Slugs.slugify(null, 100)).isEmpty();
    }

    @Test
    void truncatesWithoutTrailingDash() {
        assertThat(Slugs.slugify("abcde fghij", 6)).isEqualTo("abcde");
    }
}
