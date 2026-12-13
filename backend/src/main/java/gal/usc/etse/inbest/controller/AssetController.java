package gal.usc.etse.inbest.controller;

import gal.usc.etse.inbest.model.dto.Asset;
import gal.usc.etse.inbest.model.dto.CreateAssetRequest;
import gal.usc.etse.inbest.model.dto.MarketTrade;
import gal.usc.etse.inbest.model.dto.OrderBook;
import gal.usc.etse.inbest.model.dto.PatchOperation;
import gal.usc.etse.inbest.model.dto.PriceCandle;
import gal.usc.etse.inbest.model.dto.PriceInterval;
import gal.usc.etse.inbest.model.entity.User;
import gal.usc.etse.inbest.service.AssetService;
import gal.usc.etse.inbest.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/api/assets")
public class AssetController {

    private final AssetService assetService;
    private final UserService userService;

    public AssetController(AssetService assetService, UserService userService) {
        this.assetService = assetService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<Page<Asset>> findAssets(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(assetService.findAll(pageable).map(this::toDto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Asset> findAsset(@PathVariable("id") Long assetId) {
        //200 con el activo, o 404 si no existe
        return ResponseEntity.of(assetService.findById(assetId).map(this::toDto));
    }

    @GetMapping("/{id}/book")
    public ResponseEntity<OrderBook> findBook(@PathVariable("id") Long assetId,
            @RequestParam(name = "depth", defaultValue = "20") @Min(1) @Max(100) int depth) {
        return ResponseEntity.ok(assetService.findBook(assetId, depth));
    }

    @GetMapping("/{id}/trades")
    public ResponseEntity<Page<MarketTrade>> findTrades(@PathVariable("id") Long assetId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(assetService.findTrades(assetId, pageable).map(MarketTrade::from));
    }

    @GetMapping("/{id}/prices")
    public ResponseEntity<List<PriceCandle>> findPrices(@PathVariable("id") Long assetId,
            @RequestParam(name = "interval", defaultValue = "HOUR") PriceInterval interval,
            @RequestParam(name = "limit", defaultValue = "100") @Min(1) @Max(500) int limit) {
        return ResponseEntity.ok(assetService.findPrices(assetId, interval, limit));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Asset> createAsset(@Valid @RequestBody CreateAssetRequest request,
                                             @AuthenticationPrincipal Jwt jwt) {
        User user = userService.getOrCreate(jwt);
        Asset dto = toDto(assetService.create(user, request));
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(dto.id()).toUri();
        return ResponseEntity.created(location).body(dto);
    }

    @PatchMapping(path = "/{id}", consumes = "application/json-patch+json")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Asset> patchAsset(@PathVariable("id") Long assetId,
                                            @RequestBody List<@Valid PatchOperation> operations) {
        return ResponseEntity.ok(toDto(assetService.patch(assetId, operations)));
    }

    //Los precios de mercado no están en la entidad, salen del libro de órdenes y de los trades
    private Asset toDto(gal.usc.etse.inbest.model.entity.Asset asset) {
        return Asset.from(
                asset,
                assetService.findBestBid(asset.getId()).orElse(null),
                assetService.findBestAsk(asset.getId()).orElse(null),
                assetService.findLastTradePrice(asset.getId()).orElse(null));
    }
}
