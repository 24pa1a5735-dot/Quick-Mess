package com.campus.campuseats.service;

import com.campus.campuseats.dto.CanteenDto.CanteenResponse;
import com.campus.campuseats.dto.MenuDto.AvailabilityRequest;
import com.campus.campuseats.dto.MenuDto.MenuItemRequest;
import com.campus.campuseats.dto.MenuDto.MenuItemResponse;
import com.campus.campuseats.entity.Canteen;
import com.campus.campuseats.entity.MenuItem;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.CanteenRepository;
import com.campus.campuseats.repository.MenuItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Canteens and their menus. Students read; canteen staff write. */
@Service
public class CanteenService {

    private final CanteenRepository canteenRepository;
    private final MenuItemRepository menuItemRepository;

    public CanteenService(CanteenRepository canteenRepository,
                          MenuItemRepository menuItemRepository) {
        this.canteenRepository = canteenRepository;
        this.menuItemRepository = menuItemRepository;
    }

    /** All canteens that are currently open for orders. */
    public List<CanteenResponse> listActiveCanteens() {
        return canteenRepository.findByActiveTrue().stream()
                .map(this::toCanteenDto)
                .toList();
    }

    /** Full menu of one canteen (available and sold-out items included, excluding deleted). */
    @Transactional(readOnly = true)
    public List<MenuItemResponse> listMenu(Long canteenId) {
        requireCanteen(canteenId);
        return menuItemRepository.findByCanteenIdAndDeletedFalse(canteenId).stream()
                .map(this::toMenuDto)
                .toList();
    }

    /** Staff: add a new dish to a canteen's menu. */
    @Transactional
    public MenuItemResponse addMenuItem(MenuItemRequest req) {
        Canteen canteen = requireCanteen(req.canteenId());
        MenuItem item = new MenuItem();
        item.setCanteen(canteen);
        item.setName(req.name());
        item.setDescription(req.description());
        item.setPrice(req.price());
        item.setCategory(req.category());
        item.setPrepTimeMinutes(req.prepTimeMinutes());
        item.setImageUrl(req.imageUrl() != null && !req.imageUrl().isBlank() ? req.imageUrl().trim() : null);
        item.setAvailable(true);
        return toMenuDto(menuItemRepository.save(item));
    }

    /** Staff: switch a dish on/off (e.g. sold out for today). */
    @Transactional
    public MenuItemResponse setAvailability(Long menuItemId, AvailabilityRequest req) {
        MenuItem item = menuItemRepository.findById(menuItemId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Menu item not found"));
        item.setAvailable(req.available());
        return toMenuDto(menuItemRepository.save(item));
    }

    /** Staff: remove a dish from the active menu (soft delete to preserve order history). */
    @Transactional
    public void deleteMenuItem(Long menuItemId) {
        MenuItem item = menuItemRepository.findById(menuItemId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Menu item not found"));
        item.setDeleted(true);
        item.setAvailable(false);
        menuItemRepository.save(item);
    }

    private Canteen requireCanteen(Long canteenId) {
        return canteenRepository.findById(canteenId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Canteen not found"));
    }

    // ---- entity -> DTO mapping (we never expose entities directly) ----

    private CanteenResponse toCanteenDto(Canteen c) {
        return new CanteenResponse(c.getId(), c.getName(), c.getLocation(),
                c.getOpeningTime(), c.getClosingTime(), c.isActive());
    }

    private MenuItemResponse toMenuDto(MenuItem m) {
        return new MenuItemResponse(m.getId(), m.getCanteen().getId(), m.getCanteen().getName(),
                m.getName(), m.getDescription(), m.getPrice(), m.getCategory(),
                m.isAvailable(), m.getPrepTimeMinutes(), m.getImageUrl());
    }
}
