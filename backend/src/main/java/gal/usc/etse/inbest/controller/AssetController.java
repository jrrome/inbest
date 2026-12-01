package gal.usc.etse.inbest.controller;

import gal.usc.etse.inbest.model.dto.Asset;
import gal.usc.etse.inbest.service.AssetService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assets")
public class AssetController {

    private final AssetService assetService;

    public AssetController(AssetService assetService) {
        this.assetService = assetService;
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

    //Los precios de mercado no están en la entidad, salen del libro de órdenes y de los trades
    private Asset toDto(gal.usc.etse.inbest.model.entity.Asset asset) {
        return Asset.from(
                asset,
                assetService.findBestBid(asset.getId()).orElse(null),
                assetService.findBestAsk(asset.getId()).orElse(null),
                assetService.findLastTradePrice(asset.getId()).orElse(null));
    }
}
