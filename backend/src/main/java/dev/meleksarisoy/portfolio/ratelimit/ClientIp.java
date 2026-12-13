package dev.meleksarisoy.portfolio.ratelimit;

import java.util.regex.Pattern;

final class ClientIp {

    private static final Pattern ADDRESS = Pattern.compile("[0-9a-fA-F:.]{2,45}");

    private ClientIp() {
    }

    /**
     * Güvenilen bir ters vekilin arkasındaysak başlığın SON girdisini kullanırız: onu bize en yakın
     * vekil ekler. Baştaki girdileri istemci istediği gibi yazabilir, onlara asla güvenmeyiz.
     */
    static String resolve(String remoteAddress, String forwardedFor, boolean trustForwardedFor) {
        if (trustForwardedFor && forwardedFor != null && !forwardedFor.isBlank()) {
            String[] entries = forwardedFor.split(",", -1);
            String last = entries[entries.length - 1].strip();
            if (ADDRESS.matcher(last).matches()) {
                return last;
            }
        }
        return remoteAddress == null ? "unknown" : remoteAddress;
    }
}
