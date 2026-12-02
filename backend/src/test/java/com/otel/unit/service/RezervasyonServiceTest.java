package com.otel.unit.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.otel.entity.Rezervasyon;
import com.otel.repository.RezervasyonRepository;
import com.otel.service.RezervasyonService;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class RezervasyonServiceTest {
    private RezervasyonRepository repository;
    private RezervasyonService service;

    @BeforeEach
    void kur() {
        repository = mock(RezervasyonRepository.class);
        service = new RezervasyonService(repository);
    }

    @Test
    void cikisGirisTarihindenSonraOlmalidir() {
        LocalDate tarih = LocalDate.of(2027, 6, 10);

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.olustur(1, 2, tarih, tarih, 2));

        assertEquals(HttpStatus.BAD_REQUEST, hata.getStatusCode());
        verify(repository, never()).olustur(1, 2, tarih, tarih, 2);
    }

    @Test
    void uygunOdaIcinRezervasyonOlusturur() {
        LocalDate giris = LocalDate.of(2027, 6, 10);
        LocalDate cikis = giris.plusDays(3);
        Rezervasyon rezervasyon = new Rezervasyon(8, 2, giris, cikis, 2, "onayli");
        when(repository.olustur(1, 2, giris, cikis, 2)).thenReturn(List.of(rezervasyon));

        assertEquals(rezervasyon, service.olustur(1, 2, giris, cikis, 2));
    }

    @Test
    void uygunOlmayanOdaConflictDondurur() {
        LocalDate giris = LocalDate.of(2027, 6, 10);
        LocalDate cikis = giris.plusDays(3);
        when(repository.olustur(1, 2, giris, cikis, 5)).thenReturn(List.of());

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.olustur(1, 2, giris, cikis, 5));

        assertEquals(HttpStatus.CONFLICT, hata.getStatusCode());
    }

    @Test
    void zatenIptalRezervasyonTekrarGuncellenmez() {
        LocalDate giris = LocalDate.of(2027, 6, 10);
        Rezervasyon rezervasyon = new Rezervasyon(8, 2, giris, giris.plusDays(2), 2, "iptal");
        when(repository.kilitle(8, 1)).thenReturn(List.of(rezervasyon));

        service.iptal(8, 1);

        verify(repository, never()).iptal(8);
    }

    @Test
    void baskasininRezervasyonuIptalEdilemez() {
        when(repository.kilitle(8, 1)).thenReturn(List.of());

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.iptal(8, 1));

        assertEquals(HttpStatus.NOT_FOUND, hata.getStatusCode());
    }
}
