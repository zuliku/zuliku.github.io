# 潜影 · 海风站

《潜影 回湾纪事》Return 3.0.0 的网页试玩片段，取自 1966 年海风站的第一格底片。保留林与父亲的对话、站台探索、取景视差、合焦、曝光和手动过片。完整剧情、存档及其他地点仅保留在原游戏中。

## 操作

点击对白继续。站台的菱形标记可以走近查看。举机后左右挪步，让柱子后的小红旗露出来，再调焦使两根桅杆合一。按下快门后，沿弧线拖动扳手或点过片。洗好的照片可以保存到自己的设备。

| 操作 | 键盘 |
| --- | --- |
| 继续对白 / 快门 / 持续过片 | 空格 |
| 走动或挪步 | A、D 或左右方向键 |
| 查看身边的物件 | E |
| 举机或收起相机 | C |
| 调焦 | W、S 或上下方向键 |
| 辅助挪步或合焦 | F |
| 再拍一张 | R |

## 版本与素材

按原工程 `LATENT-Return-3.0.0-Source` 的 `bridge` 目录比对。试玩的 25 份原始图片和音效均保留原文件名及内容，SHA-256 与该版本的源文件逐项一致。

- `pixel/return30/` 下的 station_day、station_track、station_bench、station_lips、station_mast 用于站台和取景器。
- `pixel/` 下的 actors0、a_crew、a_hill、ilandingsky、ilandingridge、sea0、inlet_fleet、inlet_sampan、sampan、shore21_stationpink 用于人物和海湾。
- `pixel/` 下的 s2_plate、s2_arm、s2_dials、s2_rewind 用于相机和过片扳手。
- `audio/` 下的 sea.ogg 和 camera_open、ring_0、s2_0、step_tile_0、wind_0 五段 WAV 用于海浪与操作音效。声音默认关闭。

## 网页移植

以原工程 `places/Station.gd` 和 `core/World.gd` 的绘制坐标、图集帧和近远景位移为基础。对白和拍摄流程来自 `book/Focus.gd`、`book/Darkslide.gd`，焦距刻度来自 `core/Imager.gd`，过片机构来自 `book/Lever.gd` 和 `ui/Hearth.gd`。网页用 Canvas 2D 和原生 JavaScript 实现，简化了水面光影、步态及镜头过渡，增加了触控按钮、局部提示和 PNG 保存。

此目录可独立静态托管。照片由浏览器在本地生成，页面不使用第三方服务，也不上传照片。
