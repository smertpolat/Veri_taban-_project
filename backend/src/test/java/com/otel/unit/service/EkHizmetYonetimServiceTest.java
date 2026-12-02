package com.otel.unit.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.otel.entity.EkHizmet;
import com.otel.repository.EkHizmetYonetimRepository;
import com.otel.service.EkHizmetYonetimService;
import java.math.BigDecimal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class EkHizmetYonetimServiceTest {
    private EkHizmetYonetimRepository repository;
    private EkHizmetYonetimService service;

    @BeforeEach
    void kur() {
        repository = mock(EkHizmetYonetimRepository.class);
        service = new EkHizmetYonetimService(repository);
    }

    @Test
    void hizmetEkler() {
        EkHizmet hizmet = new EkHizmet(null, "Kahvaltı", new BigDecimal("350.00"));
        when(repository.ekle(hizmet)).thenReturn(9L);

        assertEquals(9L, service.ekle(hizmet));
    }

    @Test
    void olmayanHizmetGuncellenemez() {
        EkHizmet hizmet = new EkHizmet(9L, "Kahvaltı", new BigDecimal("375.00"));
        when(repository.guncelle(9, hizmet)).thenReturn(0);

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.guncelle(9, hizmet));

        assertEquals(HttpStatus.NOT_FOUND, hata.getStatusCode());
    }

    @Test
    void hizmetSiler() {
        when(repository.sil(9)).thenReturn(1);

        service.sil(9);

        verify(repository).sil(9);
    }
}
