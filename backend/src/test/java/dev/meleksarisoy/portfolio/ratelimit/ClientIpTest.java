package dev.meleksarisoy.portfolio.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ClientIpTest {

    @Test
    void ignoresTheHeaderUnlessProxiesAreTrusted() {
        assertThat(ClientIp.resolve("10.0.0.5", "1.2.3.4", false)).isEqualTo("10.0.0.5");
    }

    @Test
    void usesTheLastEntryWhenTrusted() {
        assertThat(ClientIp.resolve("10.0.0.5", "1.1.1.1, 2.2.2.2 ,3.3.3.3", true)).isEqualTo("3.3.3.3");
    }

    @Test
    void fallsBackToTheConnectionAddress() {
        assertThat(ClientIp.resolve("10.0.0.5", null, true)).isEqualTo("10.0.0.5");
        assertThat(ClientIp.resolve("10.0.0.5", "", true)).isEqualTo("10.0.0.5");
        assertThat(ClientIp.resolve("10.0.0.5", "   ", true)).isEqualTo("10.0.0.5");
        assertThat(ClientIp.resolve(null, null, false)).isEqualTo("unknown");
    }

    @Test
    void rejectsEntriesThatAreNotAddresses() {
        assertThat(ClientIp.resolve("10.0.0.5", "1.2.3.4, <script>", true)).isEqualTo("10.0.0.5");
        assertThat(ClientIp.resolve("10.0.0.5", "x".repeat(100), true)).isEqualTo("10.0.0.5");
        assertThat(ClientIp.resolve("10.0.0.5", "unknown", true)).isEqualTo("10.0.0.5");
        assertThat(ClientIp.resolve("10.0.0.5", "1.2.3.4,", true)).isEqualTo("10.0.0.5");
    }

    @Test
    void acceptsIpv6Addresses() {
        assertThat(ClientIp.resolve("10.0.0.5", "2001:db8::1", true)).isEqualTo("2001:db8::1");
    }
}
