<script lang="ts">
    import { onMount } from 'svelte';
    import Chart from 'chart.js/auto';
    import { t } from '$methods/i18n';

    let canvas: HTMLCanvasElement;

    export let grades;
    export let gradesFrequency;
    export let gradesFrequencyBackground;
    export let maxFrequency;

    function getChartColors() {
        const isDarkMode = document.body.classList.contains('dark');
        const computedStyles = getComputedStyle(document.body);

        return {
            primaryColor:  isDarkMode ? 'pink' : 'red',
            secondaryColor: isDarkMode ? 'yellow' : 'purple'
        };
    }

    onMount(() => {
        const root = document.body.classList.contains('dark') ? document.body : document.documentElement;
        const primaryColor = getComputedStyle(root).getPropertyValue('--first-track').trim();
        const secondaryColor = getComputedStyle(root).getPropertyValue('--second-track').trim();

        const chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: grades,
                datasets: [
                {
                    label: 'Test',
                    data: gradesFrequency,
                    barThickness: 15,
                    backgroundColor: primaryColor,
                    borderRadius: 10,
                    order: 1,
                    grouped: false
                },
                {
                    label: 'Track',
                    data: gradesFrequencyBackground,
                    barThickness: 15,
                    borderRadius: 10,
                    backgroundColor: secondaryColor,
                    order: 2,
                    grouped: false
                }
                ]
            },
            options: {
                animation: {
                    duration: 1200,
                    easing: 'easeOutQuart'
                },
                plugins: {
                    legend: { display: false },
                    title: {
                        display: true,
                        text: $t('course.dist'),
                        color: primaryColor
                    }
                },
                scales: {
                    x: { grid: { display: false } },
                    y: { 
                        grid: { display: false }, 
                        beginAtZero: true,
                        max: maxFrequency
                    }
                }
            }
        });

        return () => {
            chart.destroy();
        };
    });
</script>

<canvas bind:this={canvas}></canvas>