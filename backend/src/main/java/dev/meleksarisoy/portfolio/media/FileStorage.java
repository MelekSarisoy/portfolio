package dev.meleksarisoy.portfolio.media;

import java.util.Optional;

/** Dosyaların nerede durduğunu soyutlar. Yayında başka bir uygulama (ör. nesne depolama) yazılabilir. */
public interface FileStorage {

    void save(String name, byte[] content);

    Optional<byte[]> read(String name);

    /** Dosya yoksa ya da silinemezse hata fırlatmaz. */
    void delete(String name);
}
