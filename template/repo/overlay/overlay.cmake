# overlay.cmake -- the settings menu's CMake part. include() it from the engine/runtime CMakeLists.txt, or copy what you need.
# Extracted from github.com/sanyokkua/nfsu2-xbox-port (Metal, engine/CMakeLists.txt) and github.com/sanyokkua/nfs-hp2-ps2-port
# (Vulkan) (GPL-3.0-or-later). TODO(port): set OVERLAY_BACKEND, name your target, check the paths after copying overlay/ to
# where your build expects it (the Xbox ports keep src/overlay + third_party/{imgui,fonts}; here they are overlay/).
#
#   set(OVERLAY_BACKEND vulkan)      # or metal
#   set(OVERLAY_TARGET   my_game)    # the executable that gets the overlay
#   include(overlay/overlay.cmake)

set(OVERLAY_DIR ${CMAKE_CURRENT_LIST_DIR})
set(IMGUI_DIR   ${OVERLAY_DIR}/third_party/imgui)
if(NOT OVERLAY_BACKEND)
    set(OVERLAY_BACKEND vulkan)
endif()

# The font: Roboto Medium (Apache-2.0), compiled in as overlay_font.inc = the .ttf's bytes as "0x..," text.
file(READ ${OVERLAY_DIR}/fonts/Roboto-Medium.ttf OVERLAY_FONT_HEX HEX)
string(REGEX REPLACE "([0-9a-f][0-9a-f])" "0x\\1," OVERLAY_FONT_BYTES "${OVERLAY_FONT_HEX}")
file(WRITE ${CMAKE_CURRENT_BINARY_DIR}/generated/overlay_font.inc "${OVERLAY_FONT_BYTES}\n")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${OVERLAY_DIR}/fonts/Roboto-Medium.ttf)

# The version and commit the Advanced page's about text shows.
set(PORT_VERSION "dev")
if(EXISTS ${CMAKE_CURRENT_SOURCE_DIR}/VERSION)
    file(STRINGS ${CMAKE_CURRENT_SOURCE_DIR}/VERSION PORT_VERSION LIMIT_COUNT 1)
endif()
execute_process(COMMAND git -C ${CMAKE_CURRENT_SOURCE_DIR} rev-parse --short HEAD
                OUTPUT_VARIABLE PORT_COMMIT OUTPUT_STRIP_TRAILING_WHITESPACE ERROR_QUIET)
if(NOT PORT_COMMIT)
    set(PORT_COMMIT "local")
endif()

set(IMGUI_CORE ${IMGUI_DIR}/imgui.cpp ${IMGUI_DIR}/imgui_draw.cpp ${IMGUI_DIR}/imgui_tables.cpp ${IMGUI_DIR}/imgui_widgets.cpp)
set(OVERLAY_OPTIONS_SRC ${OVERLAY_DIR}/example_options.c)   # TODO(port): your options file

if(OVERLAY_BACKEND STREQUAL "metal")
    add_library(imgui STATIC ${IMGUI_CORE} ${IMGUI_DIR}/backends/imgui_impl_metal.mm)
    target_include_directories(imgui PUBLIC ${IMGUI_DIR} ${IMGUI_DIR}/backends)
    set_source_files_properties(${IMGUI_DIR}/backends/imgui_impl_metal.mm PROPERTIES COMPILE_OPTIONS "-fobjc-arc")
    target_link_libraries(imgui PUBLIC "-framework Metal" "-framework QuartzCore" "-framework Foundation")
    target_compile_definitions(${OVERLAY_TARGET} PRIVATE OVERLAY_USE_SDL2)   # the Metal backend is written against SDL2
    target_sources(${OVERLAY_TARGET} PRIVATE ${OVERLAY_DIR}/metal/overlay.mm ${OVERLAY_OPTIONS_SRC})
    set_source_files_properties(${OVERLAY_DIR}/metal/overlay.mm PROPERTIES COMPILE_OPTIONS "-fobjc-arc"
                                INCLUDE_DIRECTORIES ${CMAKE_CURRENT_BINARY_DIR}/generated)
    target_link_libraries(${OVERLAY_TARGET} PRIVATE imgui "-framework Metal" "-framework QuartzCore" "-framework AppKit")
else()
    # Vulkan is loaded by hand in the renderer (VK_NO_PROTOTYPES, MoltenVK dlopened): the ImGui backend gets its functions
    # from the renderer's vkGetInstanceProcAddr (IMGUI_IMPL_VULKAN_NO_PROTOTYPES). Needs SDL3's and the Vulkan headers on the
    # include path.
    target_sources(${OVERLAY_TARGET} PRIVATE ${IMGUI_CORE} ${IMGUI_DIR}/backends/imgui_impl_vulkan.cpp
                   ${OVERLAY_DIR}/core-vulkan/overlay_core.cpp ${OVERLAY_DIR}/core-vulkan/overlay_vk.cpp ${OVERLAY_OPTIONS_SRC})
    target_include_directories(${OVERLAY_TARGET} PRIVATE ${OVERLAY_DIR} ${OVERLAY_DIR}/core-vulkan ${IMGUI_DIR}
                               ${IMGUI_DIR}/backends ${CMAKE_CURRENT_BINARY_DIR}/generated)
    target_compile_definitions(${OVERLAY_TARGET} PRIVATE IMGUI_IMPL_VULKAN_NO_PROTOTYPES)
endif()
# overlay_core.cpp is C++ and example_options.c is C: both see overlay_options.h/overlay.h in OVERLAY_DIR.
target_include_directories(${OVERLAY_TARGET} PRIVATE ${OVERLAY_DIR})
set_source_files_properties(${OVERLAY_OPTIONS_SRC} PROPERTIES COMPILE_DEFINITIONS
    "@PREFIX@_PORT_VERSION=\"${PORT_VERSION}\";@PREFIX@_PORT_COMMIT=\"${PORT_COMMIT}\"")
