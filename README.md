# NZM 收藏进度

Vue 3 + Vite 纯前端收藏进度页。收藏数据和图标由 Vite 加载，个人进度保存在当前浏览器的 `localStorage` 中。

## 运行

使用 Node.js 20.19+ 或 22.12+。在项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

`npm start` 也可以启动开发服务。默认地址为 [http://127.0.0.1:5174](http://127.0.0.1:5174)。为保持浏览器存档地址一致，端口被占用时不会自动切换。可通过 `PORT` 或 `npm run dev -- --port 8080` 指定端口。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 检查数据解析、图标、统计、筛选、排序及进度文件兼容性 |
| `npm run build` | 将 Vue 前端编译到 `dist/` |
| `npm run preview` | 预览已编译的页面，默认端口为 4173 |

部署时将整个 `dist/` 发布到静态站点即可，无需额外的 Node 接口、Game 目录或存档文件。用 `npm run preview` 在本地检查构建结果。

## 数据目录

服务启动时优先使用本项目的 `Game/`。如果目录不存在，则只读使用同级项目的 `../nzm-collection/Game/`。要独立运行，可将完整的原始 `Game` 目录放入本项目根目录后重启服务。

```text
Game/
  DataTables/
    CollectionSystem/
      CollectionMainTypeTable.json
      CollectionSubTypeTable.json
      CollectionTable.json
    System/Items/CommonItemDataTable.json
  UI/UI_Textures/Icons/
```

- `scripts/build-data.mjs` 在内存中关联四张表，由 Vite 虚拟模块 `virtual:nzm-collections` 提供给 Vue，不生成中间 JSON 或图标目录。
- 开发时按需读取原图。构建时仅打包收藏引用的图标，缺图的收藏保留计分并显示问号。发布后如需更新数据或图标，请重新构建并部署。
- `src/components/AccessPopover.vue` 保留旧页面中单独补充的 6 条活动时间，仅在原表获取方式为「参与活动获得」时展示。

## 进度与操作

- 点击卡片查看获取方式。开启编辑模式后可逐项标记，分组操作作用于整个子分类，包括筛选隐藏的条目。搜索支持名称、收藏 ID 和道具 ID。
- **保存** 将当前进度写入 `localStorage` 的 `nzm-collection:state`。关闭编辑模式保留本次修改，刷新时恢复上次手动保存的进度。
- **导入** 选择 JSON 备份或旧版 `data/state.json`。导入后核对件数和分数，再点击「保存」。已有标记会在替换前要求确认，文件无效时保留当前进度。
- **导出** 下载包含当前全部标记的 JSON 文件，包含未保存的修改。导出与浏览器存档共用 `owned` 和 `updatedAt` 字段，`owned` 为收藏 ID 数组。
- 浏览器存档按协议、主机名和端口隔离。换浏览器、切换地址或清理站点数据前请先导出备份。首次使用新地址时进度为空，旧存档不会自动打包进网页。
