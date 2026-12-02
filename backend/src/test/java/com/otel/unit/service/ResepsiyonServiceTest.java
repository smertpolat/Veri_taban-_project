package com.otel.unit.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.otel.entity.KonaklamaTutari;
import com.otel.repository.ResepsiyonRepository;
import com.otel.service.ResepsiyonService;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class ResepsiyonServiceTest {
    private ResepsiyonRepository repository;
    private ResepsiyonService service;

    @BeforeEach
    void kur() {
        repository = mock(ResepsiyonRepository.class);
        service = new ResepsiyonService(repository);
    }

    @Test
    void checkInUygunRezervasyondaKonaklamaKimliginiDondurur() {
        when(repository.rezervasyonuKilitle(12)).thenReturn(true);
        when(repository.checkIn(12, 7)).thenReturn(List.of(41L));

        assertEquals(41L, service.checkIn(12, 7));
    }

    @Test
    void checkInOlmayanRezervasyondaNotFoundDondurur() {
        when(repository.rezervasyonuKilitle(99)).thenReturn(false);

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.checkIn(99, 7));

        assertEquals(HttpStatus.NOT_FOUND, hata.getStatusCode());
    }

    @Test
    void kapaliKonaklamayaHizmetEklenemez() {
        when(repository.konaklamayiKilitle(5)).thenReturn(List.of(false));

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.hizmetEkle(5, 3, 2));

        assertEquals(HttpStatus.CONFLICT, hata.getStatusCode());
    }

    @Test
    void hizmetEkleninceYeniKaydinKimliginiDondurur() {
        when(repository.konaklamayiKilitle(5)).thenReturn(List.of(true));
        when(repository.hizmetEkle(5, 3, 2)).thenReturn(List.of(28L));

        assertEquals(28L, service.hizmetEkle(5, 3, 2));
    }

    @Test
    void tutarRepositorySonucunuDondurur() {
        KonaklamaTutari tutar = new KonaklamaTutari(
                new BigDecimal("1200.00"), new BigDecimal("250.00"), new BigDecimal("1450.00"));
        when(repository.konaklamayiKilitle(5)).thenReturn(List.of(true));
        when(repository.tutar(5)).thenReturn(tutar);

        assertEquals(tutar, service.tutar(5));
    }

    @Test
    void resepsiyonPersoneliOdemeIleCheckOutYapabilir() {
        when(repository.konaklamayiKilitle(5)).thenReturn(List.of(true));
        when(repository.personelBul(7)).thenReturn(List.of(11L));

        service.checkOut(5, 7, "kart");

        verify(repository).checkOut(5, 11, "kart");
    }

    @Test
    void personelOlmayanHesapCheckOutYapamaz() {
        when(repository.konaklamayiKilitle(5)).thenReturn(List.of(true));
        when(repository.personelBul(7)).thenReturn(List.of());

        ResponseStatusException hata = assertThrows(ResponseStatusException.class,
                () -> service.checkOut(5, 7, "nakit"));

        assertEquals(HttpStatus.FORBIDDEN, hata.getStatusCode());
    }
}
